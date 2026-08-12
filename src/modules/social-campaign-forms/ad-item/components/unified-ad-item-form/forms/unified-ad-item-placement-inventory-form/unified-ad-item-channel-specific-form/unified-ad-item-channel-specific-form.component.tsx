import { carterColors, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { Card, Select, SelectOption } from 'carter-dsl';
import { ChannelCode } from 'types';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
// import { isAllowedHttpOrHttpsUrl } from '@/common/schemas/social-creative-schema.yup';
import {
  LabeledUrlValue,
  UnifiedAdItemFormInput,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import {
  useYoutubeChannelSearch,
  useYoutubeVideoSearch,
} from '@/modules/social-campaign-forms/ad-item/helper/youtube-search.helper';
import { CopyPlus, CircleAlert, CircleCheck } from '@/lib/icons';
import Field from '@/components/field/field.component';
import styles from './unified-ad-item-channel-specific-form.module.scss';

// type ChipListInputProps = {
//   values: string[];
//   helperText?: string;
//   onChange: (values: string[]) => void;
//   placeholder?: string;
//   /** Returns an error message when the trimmed value is invalid; omit to accept anything. */
//   validate?: (value: string) => string | undefined;
// };

// const ChipListInput: React.FC<ChipListInputProps> = ({ values, onChange, helperText, placeholder, validate }) => {
//   const [inputValue, setInputValue] = useState('');
//   const [error, setError] = useState<string | undefined>();

//   const handleAdd = () => {
//     const trimmed = inputValue.trim();
//     if (!trimmed) return;

//     const validationError = validate?.(trimmed);
//     if (validationError) {
//       setError(validationError);
//       return;
//     }

//     if (!values.includes(trimmed)) {
//       onChange([...values, trimmed]);
//     }
//     setInputValue('');
//     setError(undefined);
//   };

//   const handleRemove = (index: number) => {
//     onChange(values.filter((_, valueIndex) => valueIndex !== index));
//   };

//   return (
//     <div className={styles.chip_input_wrapper}>
//       <TextField
//         value={inputValue}
//         placeholder={placeholder}
//         onChange={event => {
//           setInputValue(event.target.value);
//           if (error) setError(undefined);
//         }}
//         helperText={error || helperText}
//         validationState={error ? 'error' : 'none'}
//         onKeyDown={event => {
//           if (event.key === 'Enter') {
//             event.preventDefault();
//             handleAdd();
//           }
//         }}
//       />
//       {values.length > 0 && (
//         <div className={styles.chip_list}>
//           {values.map((value, index) => (
//             <Chip key={`${value}-${index}`} label={value} onRemove={() => handleRemove(index)} />
//           ))}
//         </div>
//       )}
//     </div>
//   );
// };

const toSelectValues = (items?: LabeledUrlValue[]): string[] => (items || []).map(item => item.url || '');

/** Select works in plain url strings; re-attach each url's label from what's already known or the current search results. */
const toLabeledUrls = (
  urls: string[],
  known: LabeledUrlValue[] | undefined,
  options: SelectOption[],
): LabeledUrlValue[] =>
  urls.map(url => {
    const existing = known?.find(item => item.url === url);
    if (existing) return existing;
    const option = options.find(opt => opt.value === url);
    return { url, label: (typeof option?.label === 'string' ? option.label : url) || url };
  });

const UnifiedAdItemChannelSpecificForm: React.FC = () => {
  const { values, setFieldValue } = useFormikContext<UnifiedAdItemFormInput>();
  const isPlacementSelected = values.inventory?.placements?.length > 0;
  const isYouTube = values.adAccounts?.find(data => data.dspCode === ChannelCode.Youtube);

  const channelSearch = useYoutubeChannelSearch(Boolean(isYouTube));
  const videoSearch = useYoutubeVideoSearch(Boolean(isYouTube));

  return (
    <FormCardLayout
      headerProps={{
        icon: <CopyPlus color={carterColors['red-500']} />,
        iconVariant: 'danger',
        title: 'Channel-Specific Details',
        subTitle: 'Some channels require additional configuration for selected placements',
      }}
      collapseProps={{
        defaultExpanded: true,
      }}
    >
      <div className={styles.channel_specific_wrapper}>
        {isYouTube ? (
          <div className={styles.content_container}>
            <Card className={styles.card_container}>
              <div className={styles.content_row}>
                <Field label={<Typography>YouTube channels</Typography>} className={styles.field_item}>
                  <Select
                    type="multi"
                    placeholder="Search by name, handle or URL"
                    helperText="Add multiple by pasting handles or URLs."
                    value={toSelectValues(values.channelSpecificDetails?.youtubeChannelLinks)}
                    onValueChange={urls =>
                      setFieldValue(
                        'channelSpecificDetails.youtubeChannelLinks',
                        toLabeledUrls(urls, values.channelSpecificDetails?.youtubeChannelLinks, channelSearch.options),
                      )
                    }
                    knownOptions={(values.channelSpecificDetails?.youtubeChannelLinks || []).map(item => ({
                      value: item.url || '',
                      label: item.label || item.url || '',
                    }))}
                    list={
                      {
                        options: channelSearch.options,
                        loading: channelSearch.isLoading,
                        onSearch: channelSearch.handleSearch,
                        onLoadMore: channelSearch.hasNextPage ? channelSearch.handleLoadMore : undefined,
                      } as never
                    }
                  />
                </Field>
                <Field label={<Typography>YouTube videos</Typography>} className={styles.field_item}>
                  <Select
                    type="multi"
                    placeholder="Search by title, URL or video ID"
                    helperText="Add multiple by pasting video URLs or IDs."
                    value={toSelectValues(values.channelSpecificDetails?.youtubeVideoLinks)}
                    onValueChange={urls =>
                      setFieldValue(
                        'channelSpecificDetails.youtubeVideoLinks',
                        toLabeledUrls(urls, values.channelSpecificDetails?.youtubeVideoLinks, videoSearch.options),
                      )
                    }
                    knownOptions={(values.channelSpecificDetails?.youtubeVideoLinks || []).map(item => ({
                      value: item.url || '',
                      label: item.label || item.url || '',
                    }))}
                    list={
                      {
                        options: videoSearch.options,
                        loading: videoSearch.isLoading,
                        onSearch: videoSearch.handleSearch,
                        onLoadMore: videoSearch.hasNextPage ? videoSearch.handleLoadMore : undefined,
                      } as never
                    }
                  />
                </Field>
              </div>
              {/* need it later */}
              {/* <div className={styles.content_row}>
                <Field label={<Typography>Website URLs</Typography>} className={styles.field_item}>
                  <ChipListInput
                    values={values.channelSpecificDetails?.websiteUrls || []}
                    onChange={value => setFieldValue('channelSpecificDetails.websiteUrls', value)}
                    placeholder="Enter a website URL"
                    helperText="Add multiple domains."
                    validate={value => (isAllowedHttpOrHttpsUrl(value) ? undefined : 'Enter a valid URL')}
                  />
                </Field>
                <Field label={<Typography>Apps</Typography>} className={styles.field_item}>
                  <ChipListInput
                    values={values.channelSpecificDetails?.appLinks || []}
                    onChange={value => setFieldValue('channelSpecificDetails.appLinks', value)}
                    placeholder="Enter an app link"
                    helperText="Add multiple app names or package IDs."
                    validate={value => (isAllowedHttpOrHttpsUrl(value) ? undefined : 'Enter a valid URL')}
                  />
                </Field>
              </div> */}
            </Card>
          </div>
        ) : (
          <div className={styles.no_content_container}>
            {isPlacementSelected ? (
              <CircleCheck color={carterColors['green-500']} />
            ) : (
              <CircleAlert color={carterColors['text-400']} />
            )}
            <Typography
              variant="body-regular"
              color={isPlacementSelected ? carterColors['green-500'] : carterColors['text-400']}
            >
              {isPlacementSelected
                ? 'No Channel specific details required'
                : 'Select placements above to configure channel-specific details'}
            </Typography>
          </div>
        )}
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAdItemChannelSpecificForm;
